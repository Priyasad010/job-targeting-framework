import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import type { CoverLetterModel, CvModel } from "@/lib/pdf/models";

// One column, built-in Helvetica and real text, so applicant tracking systems can read it.
const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#111111",
    lineHeight: 1.4,
  },
  name: { fontSize: 20, fontFamily: "Helvetica-Bold", lineHeight: 1.2 },
  headline: { fontSize: 11, marginTop: 2, lineHeight: 1.3 },
  contact: { marginTop: 4, fontSize: 9, color: "#333333", lineHeight: 1.3 },
  section: { marginTop: 12 },
  heading: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    borderBottom: "1pt solid #111111",
    paddingBottom: 2,
    marginBottom: 5,
  },
  entry: { marginBottom: 7 },
  entryTitle: { fontFamily: "Helvetica-Bold" },
  entryMeta: { color: "#333333" },
  bullet: { flexDirection: "row", marginTop: 2 },
  bulletMark: { width: 10 },
  bulletText: { flex: 1 },
  paragraph: { marginBottom: 9 },
});

type Header = { name: string; headline: string; contact: string[] };

function Heading({ children }: { children: string }) {
  return <Text style={styles.heading}>{children}</Text>;
}

function Top({ header }: { header: Header }) {
  return (
    <View>
      <Text style={styles.name}>{header.name}</Text>
      {header.headline ? <Text style={styles.headline}>{header.headline}</Text> : null}
      <Text style={styles.contact}>{header.contact.join("  |  ")}</Text>
    </View>
  );
}

export function CvDocument({ header, cv }: { header: Header; cv: CvModel }) {
  return (
    <Document title={`${header.name} - CV`} author={header.name}>
      <Page size="A4" style={styles.page}>
        <Top header={header} />

        {cv.summary ? (
          <View style={styles.section}>
            <Heading>Summary</Heading>
            <Text>{cv.summary}</Text>
          </View>
        ) : null}

        {cv.entries.length > 0 ? (
          <View style={styles.section}>
            <Heading>Experience and projects</Heading>
            {cv.entries.map((entry) => (
              <View key={entry.heading} style={styles.entry} wrap={false}>
                <Text style={styles.entryTitle}>{entry.heading}</Text>
                {entry.subheading || entry.period ? (
                  <Text style={styles.entryMeta}>
                    {[entry.subheading, entry.period].filter(Boolean).join(", ")}
                  </Text>
                ) : null}
                {entry.bullets.map((bullet) => (
                  <View key={bullet} style={styles.bullet}>
                    <Text style={styles.bulletMark}>-</Text>
                    <Text style={styles.bulletText}>{bullet}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        ) : null}

        {cv.education.length > 0 ? (
          <View style={styles.section}>
            <Heading>Education</Heading>
            {cv.education.map((item) => (
              <View key={item.degree} style={styles.entry} wrap={false}>
                <Text style={styles.entryTitle}>{item.degree}</Text>
                <Text style={styles.entryMeta}>
                  {item.institution}, {item.period}
                </Text>
                {item.details.map((detail) => (
                  <Text key={detail}>{detail}</Text>
                ))}
              </View>
            ))}
          </View>
        ) : null}

        {cv.skills.length > 0 ? (
          <View style={styles.section}>
            <Heading>Skills</Heading>
            <Text>{cv.skills.join(", ")}</Text>
          </View>
        ) : null}

        {cv.certificates.length > 0 ? (
          <View style={styles.section}>
            <Heading>Certificates</Heading>
            {cv.certificates.map((certificate) => (
              <Text key={certificate.title} style={{ marginBottom: 2 }}>
                {certificate.title}, {certificate.issuer}
                {certificate.date ? ` (${certificate.date})` : ""}
              </Text>
            ))}
          </View>
        ) : null}
      </Page>
    </Document>
  );
}

export function CoverLetterDocument({
  header,
  letter,
  date,
  company,
  jobTitle,
  links,
}: {
  header: Header;
  letter: CoverLetterModel;
  date: string;
  company: string;
  jobTitle: string;
  links: { label: string; url: string }[];
}) {
  return (
    <Document title={`${header.name} - Cover letter`} author={header.name}>
      <Page size="A4" style={{ ...styles.page, fontSize: 11 }}>
        <Top header={header} />
        <Text style={{ marginTop: 22 }}>{date}</Text>
        <Text style={{ marginTop: 10 }}>Re: {jobTitle}</Text>
        <Text style={{ marginBottom: 14 }}>{company}</Text>
        <Text style={styles.paragraph}>Dear Hiring Team,</Text>
        {letter.paragraphs.map((paragraph) => (
          <Text key={paragraph} style={styles.paragraph}>
            {paragraph}
          </Text>
        ))}
        <Text style={{ marginTop: 6 }}>Sincerely,</Text>
        <Text style={styles.entryTitle}>{header.name}</Text>
        {links.map((link) => (
          <Link key={link.url} src={link.url} style={{ color: "#111111", fontSize: 9 }}>
            {link.label}
          </Link>
        ))}
      </Page>
    </Document>
  );
}
