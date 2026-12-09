export default function or(...values) {
  return values.find(Boolean) ?? values.at(-1);
}
