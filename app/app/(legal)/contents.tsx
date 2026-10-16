import styles from './legal.module.css';

export function PolicyContents({ items }: { items: readonly (readonly [string, string])[] }) {
  return <nav aria-label="On this page" className={styles.contents}>
    <p>On this page</p>
    <ul>{items.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ul>
  </nav>;
}
