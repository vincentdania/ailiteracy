import { readFileSync } from "node:fs";
import path from "node:path";
import { Document, Font, Page, Path, Polygon, Rect, StyleSheet, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import qrcode from "qrcode-generator";
import { formatDate } from "@/lib/time";

/**
 * The certificate as an A4 landscape PDF in the Learn Hyrax design.
 * Fonts are full-coverage static instances of Fraunces and Public Sans (OFL),
 * so names with Yoruba, Igbo and Hausa diacritics render correctly.
 */
const FONT_DIR = path.join(process.cwd(), "public", "fonts", "certificate");
let registered = false;
function registerFonts() {
  if (registered) return;
  Font.register({ family: "Fraunces", src: path.join(FONT_DIR, "Fraunces-SemiBold.ttf"), fontWeight: 600 });
  Font.register({ family: "Public Sans", fonts: [
    { src: path.join(FONT_DIR, "PublicSans-Regular.ttf"), fontWeight: 400 },
    { src: path.join(FONT_DIR, "PublicSans-SemiBold.ttf"), fontWeight: 600 },
  ] });
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}

let wordmark: { paths: string[]; polygons: string[] } | null = null;
function hyraxWordmark() {
  if (!wordmark) {
    const svg = readFileSync(path.join(process.cwd(), "public", "brand", "hyrax-logo.svg"), "utf8");
    wordmark = { paths: [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((match) => match[1]!), polygons: [...svg.matchAll(/<polygon[^>]*\spoints="([^"]+)"/g)].map((match) => match[1]!) };
  }
  return wordmark;
}

const INK = "#10294F";
const ACCENT = "#C8742B";
const PAPER = "#FAF7F2";
const MUTED = "#4D5768";

const styles = StyleSheet.create({
  page: { backgroundColor: PAPER, fontFamily: "Public Sans", color: INK, padding: 28 },
  frame: { flex: 1, borderWidth: 1.5, borderColor: INK, padding: 44, position: "relative" },
  inner: { position: "absolute", top: 6, left: 6, right: 6, bottom: 6, borderWidth: 0.5, borderColor: ACCENT },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  learn: { fontSize: 12, fontWeight: 600, letterSpacing: 0.5, color: INK },
  eyebrow: { fontSize: 10, fontWeight: 600, letterSpacing: 2.4, color: ACCENT, textTransform: "uppercase" },
  title: { fontFamily: "Fraunces", fontWeight: 600, fontSize: 34, marginTop: 34 },
  certify: { fontSize: 12, color: MUTED, marginTop: 22 },
  name: { fontFamily: "Fraunces", fontWeight: 600, fontSize: 40, marginTop: 8, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: "#CFC6B8" },
  body: { fontSize: 12, color: MUTED, marginTop: 16, lineHeight: 1.5, maxWidth: 520 },
  course: { fontFamily: "Fraunces", fontWeight: 600, fontSize: 20, color: INK, marginTop: 6 },
  footer: { position: "absolute", left: 44, right: 44, bottom: 40, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  label: { fontSize: 8, fontWeight: 600, letterSpacing: 1.6, color: MUTED, textTransform: "uppercase" },
  value: { fontSize: 12, fontWeight: 600, marginTop: 4 },
  signLine: { width: 190, borderTopWidth: 1, borderTopColor: INK, paddingTop: 6 },
  qrBox: { alignItems: "center" },
  small: { fontSize: 8, color: MUTED, marginTop: 4 },
});

function QrCode({ text, size }: { text: string; size: number }) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const cells: { x: number; y: number }[] = [];
  for (let row = 0; row < count; row++) for (let col = 0; col < count; col++) if (qr.isDark(row, col)) cells.push({ x: col, y: row });
  return <Svg width={size} height={size} viewBox={`-2 -2 ${count + 4} ${count + 4}`}>
    <Rect x={-2} y={-2} width={count + 4} height={count + 4} fill="#FFFFFF" />
    {cells.map((cell) => <Rect key={`${cell.x}-${cell.y}`} x={cell.x} y={cell.y} width={1.02} height={1.02} fill={INK} />)}
  </Svg>;
}

export type CertificateData = {
  publicId: string;
  recipientName: string;
  courseTitle: string;
  completedAt: Date;
  signatoryName: string;
  signatoryTitle: string;
  verifyUrl: string;
};

export function CertificateDocument({ data }: { data: CertificateData }) {
  const logo = hyraxWordmark();
  return <Document title={`${data.courseTitle} certificate: ${data.recipientName}`} author="Hyrax" subject={`Certificate ${data.publicId}`} creator="Learn Hyrax">
    <Page size="A4" orientation="landscape" style={styles.page}>
      <View style={styles.frame}>
        <View style={styles.inner} fixed />
        <View style={styles.header}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Svg width={96} height={23.5} viewBox="0 0 632 154.5">
              {logo.paths.map((d) => <Path key={d.slice(0, 24)} d={d} fill={INK} />)}
              {logo.polygons.map((points) => <Polygon key={points.slice(0, 24)} points={points} fill={INK} />)}
            </Svg>
            <View style={{ width: 1, height: 20, backgroundColor: INK, marginHorizontal: 10 }} />
            <Text style={styles.learn}>Learn</Text>
          </View>
          <Text style={styles.eyebrow}>Certificate of completion</Text>
        </View>

        <Text style={styles.title}>Certificate of Completion</Text>
        <Text style={styles.certify}>This certifies that</Text>
        <Text style={styles.name}>{data.recipientName}</Text>
        <Text style={styles.body}>has completed all lessons, quizzes and practical assignments, and a final project reviewed by Hyrax, in the</Text>
        <Text style={styles.course}>{data.courseTitle}</Text>

        <View style={styles.footer}>
          <View>
            <Text style={styles.label}>Completed</Text>
            <Text style={styles.value}>{formatDate(data.completedAt)}</Text>
            <Text style={[styles.label, { marginTop: 14 }]}>Certificate ID</Text>
            <Text style={styles.value}>{data.publicId}</Text>
          </View>
          <View style={styles.signLine}>
            <Text style={{ fontSize: 12, fontWeight: 600 }}>{data.signatoryName}</Text>
            <Text style={{ fontSize: 9, color: MUTED, marginTop: 2 }}>{data.signatoryTitle}, Hyrax</Text>
          </View>
          <View style={styles.qrBox}>
            <QrCode text={data.verifyUrl} size={72} />
            <Text style={styles.small}>Verify at {data.verifyUrl.replace(/^https?:\/\//, "")}</Text>
          </View>
        </View>
      </View>
    </Page>
  </Document>;
}

export async function renderCertificatePdf(data: CertificateData) {
  registerFonts();
  return renderToBuffer(<CertificateDocument data={data} />);
}
