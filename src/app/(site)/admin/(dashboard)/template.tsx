// Se vuelve a montar en cada cambio de página: da una entrada suave al contenido.
export default function AdminTemplate({ children }: { children: React.ReactNode }) {
  return <div className="adm-enter">{children}</div>;
}
