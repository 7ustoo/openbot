const MATH_LABEL = /(?:^|[^$])\$\$(?!\$)(?=[^$"\n]*[\p{L}\p{N}\\])(?:\\.|[^$\\"\n])+\$\$(?!\$)/u;
const MATH_LABELS = new RegExp(MATH_LABEL, "gu");
const LESS_THAN = /<(?!br\b)/giu;

const MATH_LABEL_CSS = [
  "span > div:has(> .katex) { display: block !important; white-space: pre-wrap !important; text-align: center; }",
  "span > div > .katex { display: inline-block; vertical-align: middle; font: inherit; }",
  "span > div > .katex mi { text-transform: none; }",
  "span > div > .katex mi:not([mathvariant=normal]) { font-style: italic; }",
].join("\n");

export interface MermaidLabelConfig {
  htmlLabels: boolean;
  themeCSS?: string;
}

export async function drawMermaidSvg(
  source: string,
  draw: (source: string, labels: MermaidLabelConfig) => Promise<string>,
): Promise<string> {
  if (MATH_LABEL.test(source) && "MathMLElement" in globalThis) {
    try {
      return xmlSvg(await draw(mathSource(source), { htmlLabels: true, themeCSS: MATH_LABEL_CSS }));
    } catch {
      return draw(source, { htmlLabels: false });
    }
  }
  return draw(source, { htmlLabels: false });
}

function mathSource(source: string): string {
  return source.replace(MATH_LABELS, (label) => label.replace(LESS_THAN, "\\lt "));
}

function xmlSvg(markup: string): string {
  const svg = new DOMParser().parseFromString(markup, "text/html").querySelector("svg");
  return svg ? new XMLSerializer().serializeToString(svg) : markup;
}
