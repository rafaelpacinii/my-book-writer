import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";

export function Controls() {
  const [title, setTitle] = useState("A margem do rio");
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const invalid = !title.trim();

  return (
    <section id="controls">
      <h2>02 · Controles</h2>
      <Card>
        <form onSubmit={event => {
          event.preventDefault();
          if (!invalid) setMessage("Alteração simulada em “" + title.trim() + "”.");
        }} onChange={() => setMessage("")}>
          <div className="fields">
            <Input label="Título do capítulo" value={title}
              onChange={event => setTitle(event.target.value)}
              error={invalid ? "Informe um título." : undefined} />
            <Select label="Etapa" defaultValue="draft">
              <option value="draft">Rascunho</option>
              <option value="revision">Revisão</option>
            </Select>
          </div>
          <Checkbox label="Marcar para releitura" />
          <div className="row">
            <Button type="submit" disabled={invalid}>Aplicar exemplo</Button>
            <Button type="reset" variant="secondary" onClick={() => {
              setTitle("A margem do rio");
              setMessage("");
            }}>Redefinir</Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(true)}>
              Abrir diálogo
            </Button>
          </div>
          <p role="status">{message}</p>
        </form>
      </Card>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Descartar exemplo?"
        footer={<>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="danger" onClick={() => {
            setTitle("");
            setOpen(false);
            setMessage("");
          }}>Limpar título</Button>
        </>}>
        <p>Apenas o título de demonstração será apagado.</p>
      </Modal>
    </section>
  );
}
