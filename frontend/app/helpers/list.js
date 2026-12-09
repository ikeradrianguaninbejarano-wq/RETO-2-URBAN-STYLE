// Lista en plantillas; con {{#each (list x) key="id"}} se reinicia un componente al cambiar x.
export default function list(...items) {
  return items.filter((item) => item !== undefined && item !== null);
}
