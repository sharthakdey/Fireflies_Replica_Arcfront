import styles from "./chat.module.css";

export const brands = {
  Gmail: "/sidebar/gmail.svg",
  Slack: "/sidebar/slack.png",
  Ashby: "/connectors/ashby.svg",
  "Google Sheets": "/connectors/sheets.svg",
  Asana: "/connectors/asana.png",
  Zoom: "/connectors/zoom.svg",
};
export type Brand = keyof typeof brands;

export function BrandMarks({ names }: { names: Brand[] }) {
  return <span className={styles.marks}>{names.map(name => (
    <span key={name} title={name}><img src={brands[name]} width={20} height={20} alt={name} /></span>
  ))}</span>;
}
