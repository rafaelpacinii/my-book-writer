export function OfflineProfileHeader() {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="self-start rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
        Perfil local · este dispositivo
      </span>
      <h2 className="font-serif text-[28px] sm:text-[30px] text-foreground font-normal">
        Seu espaço de escrita.
      </h2>
      <p className="text-muted text-[14px] sm:text-[15px]">
        Usado na saudação inicial e como sugestão de autoria. Cada obra pode ter seu próprio autor ou pseudônimo.
      </p>
    </div>
  );
}
