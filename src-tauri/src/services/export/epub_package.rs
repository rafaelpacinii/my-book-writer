use super::content::escape_html;
use crate::error::AppError;
use std::io::{Cursor, Write};
use std::time::{SystemTime, UNIX_EPOCH};
use zip::{write::SimpleFileOptions, CompressionMethod, ZipWriter};

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum EpubLandmark {
    TitlePage,
    Copyright,
    Toc,
    Text,
}

struct EpubDocument {
    id: String,
    href: String,
    title: String,
    xhtml: Vec<u8>,
    landmark: Option<EpubLandmark>,
}

struct EpubResource {
    id: String,
    href: String,
    media_type: String,
    bytes: Vec<u8>,
}

pub struct EpubPackage {
    title: String,
    author: String,
    language: String,
    stylesheet: Vec<u8>,
    documents: Vec<EpubDocument>,
    resources: Vec<EpubResource>,
}

impl EpubPackage {
    pub fn new(title: &str, author: &str, language: &str) -> Self {
        Self {
            title: title.to_string(),
            author: author.to_string(),
            language: language.to_string(),
            stylesheet: Vec::new(),
            documents: Vec::new(),
            resources: Vec::new(),
        }
    }

    pub fn set_stylesheet(&mut self, css: &[u8]) {
        self.stylesheet = css.to_vec();
    }

    pub fn add_document(
        &mut self,
        href: impl Into<String>,
        title: impl Into<String>,
        xhtml: &[u8],
        landmark: Option<EpubLandmark>,
    ) {
        let index = self.documents.len();
        self.documents.push(EpubDocument {
            id: format!("doc-{index}"),
            href: href.into(),
            title: title.into(),
            xhtml: xhtml.to_vec(),
            landmark,
        });
    }

    pub fn add_resource(
        &mut self,
        href: impl Into<String>,
        bytes: &[u8],
        media_type: impl Into<String>,
    ) {
        let index = self.resources.len();
        self.resources.push(EpubResource {
            id: format!("res-{index}"),
            href: href.into(),
            media_type: media_type.into(),
            bytes: bytes.to_vec(),
        });
    }

    pub fn build(&self) -> Result<Vec<u8>, AppError> {
        self.build_inner()
            .map_err(|error| super::export_error("Falha ao empacotar arquivo EPUB.", error))
    }

    fn build_inner(&self) -> Result<Vec<u8>, Box<dyn std::error::Error>> {
        let uid = format!("urn:uuid:{}", uuid::Uuid::now_v7());
        let modified = utc_timestamp_iso8601();

        let mut writer = ZipWriter::new(Cursor::new(Vec::new()));
        let stored = SimpleFileOptions::default().compression_method(CompressionMethod::Stored);
        let deflated = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);

        // EPUB 3.0 requires `mimetype` as the very first, uncompressed entry.
        writer.start_file("mimetype", stored)?;
        writer.write_all(b"application/epub+zip")?;

        writer.start_file("META-INF/container.xml", deflated)?;
        writer.write_all(CONTAINER_XML.as_bytes())?;

        writer.start_file("OEBPS/content.opf", deflated)?;
        writer.write_all(self.render_opf(&uid, &modified).as_bytes())?;

        writer.start_file("OEBPS/nav.xhtml", deflated)?;
        writer.write_all(self.render_nav().as_bytes())?;

        writer.start_file("OEBPS/toc.ncx", deflated)?;
        writer.write_all(self.render_ncx(&uid).as_bytes())?;

        writer.start_file("OEBPS/stylesheet.css", deflated)?;
        writer.write_all(&self.stylesheet)?;

        for doc in &self.documents {
            writer.start_file(format!("OEBPS/{}", doc.href), deflated)?;
            writer.write_all(&doc.xhtml)?;
        }

        for res in &self.resources {
            writer.start_file(format!("OEBPS/{}", res.href), deflated)?;
            writer.write_all(&res.bytes)?;
        }

        Ok(writer.finish()?.into_inner())
    }

    fn render_opf(&self, uid: &str, modified: &str) -> String {
        let title = escape_html(&self.title);
        let author = escape_html(&self.author);
        let lang = escape_html(&self.language);

        let mut manifest = String::from(
            "    <item id=\"nav\" href=\"nav.xhtml\" media-type=\"application/xhtml+xml\" properties=\"nav\"/>\n\
             \x20   <item id=\"ncx\" href=\"toc.ncx\" media-type=\"application/x-dtbncx+xml\"/>\n\
             \x20   <item id=\"stylesheet\" href=\"stylesheet.css\" media-type=\"text/css\"/>\n",
        );
        let mut spine = String::new();

        for doc in &self.documents {
            let href = escape_html(&doc.href);
            manifest.push_str(&format!(
                "    <item id=\"{}\" href=\"{href}\" media-type=\"application/xhtml+xml\"/>\n",
                doc.id
            ));
            spine.push_str(&format!("    <itemref idref=\"{}\"/>\n", doc.id));
        }

        for res in &self.resources {
            let href = escape_html(&res.href);
            let media_type = escape_html(&res.media_type);
            manifest.push_str(&format!(
                "    <item id=\"{}\" href=\"{href}\" media-type=\"{media_type}\"/>\n",
                res.id
            ));
        }

        format!(
            "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n\
             <package version=\"3.0\" xmlns=\"http://www.idpf.org/2007/opf\" unique-identifier=\"epub-uid\" xml:lang=\"{lang}\">\n\
             \x20 <metadata xmlns:dc=\"http://purl.org/dc/elements/1.1/\" xmlns:opf=\"http://www.idpf.org/2007/opf\">\n\
             \x20   <dc:identifier id=\"epub-uid\">{uid}</dc:identifier>\n\
             \x20   <dc:title>{title}</dc:title>\n\
             \x20   <dc:creator id=\"epub-creator-0\">{author}</dc:creator>\n\
             \x20   <meta refines=\"#epub-creator-0\" property=\"role\" scheme=\"marc:relators\">aut</meta>\n\
             \x20   <dc:language id=\"epub-language-0\">{lang}</dc:language>\n\
             \x20   <meta property=\"dcterms:modified\">{modified}</meta>\n\
             \x20 </metadata>\n\
             \x20 <manifest>\n\
             {manifest}\
             \x20 </manifest>\n\
             \x20 <spine toc=\"ncx\">\n\
             {spine}\
             \x20 </spine>\n\
             </package>\n"
        )
    }

    fn render_nav(&self) -> String {
        let lang = escape_html(&self.language);
        let mut toc_items = String::new();
        let mut landmark_items = String::new();
        let mut body_marked = false;

        for doc in &self.documents {
            let href = escape_html(&doc.href);
            let label = escape_html(&doc.title);
            toc_items.push_str(&format!("      <li><a href=\"{href}\">{label}</a></li>\n"));
            let landmark_type = match doc.landmark {
                Some(EpubLandmark::TitlePage) => Some("titlepage"),
                Some(EpubLandmark::Copyright) => Some("copyright-page"),
                Some(EpubLandmark::Toc) => Some("toc"),
                Some(EpubLandmark::Text) if !body_marked => {
                    body_marked = true;
                    Some("bodymatter")
                }
                _ => None,
            };
            if let Some(kind) = landmark_type {
                landmark_items.push_str(&format!(
                    "      <li><a epub:type=\"{kind}\" href=\"{href}\">{label}</a></li>\n"
                ));
            }
        }

        let landmarks_section = if landmark_items.is_empty() {
            String::new()
        } else {
            format!(
                "  <nav epub:type=\"landmarks\" id=\"landmarks\" hidden=\"\">\n\
                 \x20   <h2>Guias</h2>\n\
                 \x20   <ol>\n\
                 {landmark_items}\
                 \x20   </ol>\n\
                 \x20 </nav>\n"
            )
        };

        format!(
            "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n\
             <!DOCTYPE html>\n\
             <html xmlns=\"http://www.w3.org/1999/xhtml\" xmlns:epub=\"http://www.idpf.org/2007/ops\" lang=\"{lang}\" xml:lang=\"{lang}\">\n\
             <head>\n\
             \x20 <title>Sumário</title>\n\
             \x20 <link rel=\"stylesheet\" href=\"stylesheet.css\" type=\"text/css\" />\n\
             </head>\n\
             <body>\n\
             \x20 <nav epub:type=\"toc\" id=\"toc\">\n\
             \x20   <h1>Sumário</h1>\n\
             \x20   <ol>\n\
             {toc_items}\
             \x20   </ol>\n\
             \x20 </nav>\n\
             {landmarks_section}\
             </body>\n\
             </html>\n"
        )
    }

    fn render_ncx(&self, uid: &str) -> String {
        let title = escape_html(&self.title);
        let mut points = String::new();
        for (index, doc) in self.documents.iter().enumerate() {
            let play_order = index + 1;
            let label = escape_html(&doc.title);
            let href = escape_html(&doc.href);
            points.push_str(&format!(
                "    <navPoint id=\"navPoint-{play_order}\" playOrder=\"{play_order}\">\n\
                 \x20     <navLabel><text>{label}</text></navLabel>\n\
                 \x20     <content src=\"{href}\"/>\n\
                 \x20   </navPoint>\n"
            ));
        }

        format!(
            "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n\
             <ncx xmlns=\"http://www.daisy.org/z3986/2005/ncx/\" version=\"2005-1\">\n\
             \x20 <head>\n\
             \x20   <meta name=\"dtb:uid\" content=\"{uid}\"/>\n\
             \x20   <meta name=\"dtb:depth\" content=\"1\"/>\n\
             \x20   <meta name=\"dtb:totalPageCount\" content=\"0\"/>\n\
             \x20   <meta name=\"dtb:maxPageNumber\" content=\"0\"/>\n\
             \x20 </head>\n\
             \x20 <docTitle><text>{title}</text></docTitle>\n\
             \x20 <navMap>\n\
             {points}\
             \x20 </navMap>\n\
             </ncx>\n"
        )
    }
}

const CONTAINER_XML: &str = "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n\
<container version=\"1.0\" xmlns=\"urn:oasis:names:tc:opendocument:xmlns:container\">\n\
  <rootfiles>\n\
    <rootfile full-path=\"OEBPS/content.opf\" media-type=\"application/oebps-package+xml\"/>\n\
  </rootfiles>\n\
</container>\n";

fn utc_timestamp_iso8601() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let days = (secs / 86_400) as i64;
    let rem = secs % 86_400;
    let hour = rem / 3_600;
    let minute = (rem % 3_600) / 60;
    let second = rem % 60;

    // Howard Hinnant's civil_from_days algorithm (UTC Gregorian calendar).
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = y + i64::from(month <= 2);

    format!("{year:04}-{month:02}-{day:02}T{hour:02}:{minute:02}:{second:02}Z")
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Read;
    use zip::ZipArchive;

    fn assert_valid_xml(bytes: &[u8]) {
        let mut reader = quick_xml::Reader::from_reader(bytes);
        loop {
            match reader.read_event().unwrap() {
                quick_xml::events::Event::Eof => break,
                _ => {}
            }
        }
    }

    #[test]
    fn epub_package_writes_valid_epub3_structure_with_uncompressed_mimetype_first() {
        let mut package = EpubPackage::new("Título <Especial> & Teste", "Autora & Co.", "pt-BR");
        package.set_stylesheet(b"body { margin: 5%; }");
        package.add_document(
            "title_page.xhtml",
            "Folha de Rosto",
            b"<?xml version=\"1.0\" encoding=\"utf-8\"?><html xmlns=\"http://www.w3.org/1999/xhtml\"><body><h1>Capa</h1></body></html>",
            Some(EpubLandmark::TitlePage),
        );
        package.add_document(
            "chapter_001.xhtml",
            "Capítulo 1",
            b"<?xml version=\"1.0\" encoding=\"utf-8\"?><html xmlns=\"http://www.w3.org/1999/xhtml\"><body><p>Texto</p></body></html>",
            Some(EpubLandmark::Text),
        );
        package.add_document(
            "chapter_002.xhtml",
            "Capítulo 2",
            b"<?xml version=\"1.0\" encoding=\"utf-8\"?><html xmlns=\"http://www.w3.org/1999/xhtml\"><body><p>Fim</p></body></html>",
            Some(EpubLandmark::Text),
        );
        package.add_resource(
            "images/chapter-0-0.png",
            &[0x89, b'P', b'N', b'G'],
            "image/png",
        );

        let bytes = package.build().unwrap();
        let mut archive = ZipArchive::new(Cursor::new(&bytes)).unwrap();

        // First entry MUST be uncompressed mimetype per EPUB 3.0 OCF spec.
        {
            let mut first = archive.by_index(0).unwrap();
            assert_eq!(first.name().unwrap(), "mimetype");
            assert_eq!(first.compression(), CompressionMethod::Stored);
            let mut mimetype = Vec::new();
            first.read_to_end(&mut mimetype).unwrap();
            assert_eq!(mimetype, b"application/epub+zip");
        }

        let mut files = std::collections::HashMap::new();
        for index in 0..archive.len() {
            let mut entry = archive.by_index(index).unwrap();
            let name = entry.name().unwrap().to_string();
            let mut content = Vec::new();
            entry.read_to_end(&mut content).unwrap();
            if name.ends_with(".xml")
                || name.ends_with(".opf")
                || name.ends_with(".ncx")
                || name.ends_with(".xhtml")
            {
                assert_valid_xml(&content);
            }
            files.insert(name, content);
        }

        let container = String::from_utf8(files["META-INF/container.xml"].clone()).unwrap();
        assert!(container.contains("full-path=\"OEBPS/content.opf\""));

        let opf = String::from_utf8(files["OEBPS/content.opf"].clone()).unwrap();
        assert!(opf.contains("version=\"3.0\""));
        assert!(opf.contains("Título &lt;Especial&gt; &amp; Teste"));
        assert!(opf.contains("<dc:creator id=\"epub-creator-0\">Autora &amp; Co.</dc:creator>"));
        assert!(opf.contains("<dc:language id=\"epub-language-0\">pt-BR</dc:language>"));
        assert!(opf.contains("property=\"dcterms:modified\""));
        assert!(opf.contains("href=\"images/chapter-0-0.png\" media-type=\"image/png\""));
        assert!(opf.contains("<itemref idref=\"doc-0\"/>"));
        assert!(opf.contains("<itemref idref=\"doc-2\"/>"));

        let nav = String::from_utf8(files["OEBPS/nav.xhtml"].clone()).unwrap();
        assert!(nav.contains("epub:type=\"toc\""));
        assert!(nav.contains("epub:type=\"landmarks\""));
        assert_eq!(nav.matches("epub:type=\"bodymatter\"").count(), 1);
        assert!(nav.contains("href=\"chapter_001.xhtml\""));
        assert!(nav.contains("href=\"chapter_002.xhtml\""));

        let ncx = String::from_utf8(files["OEBPS/toc.ncx"].clone()).unwrap();
        assert!(ncx.contains("playOrder=\"1\""));
        assert!(ncx.contains("playOrder=\"3\""));
    }
}
