// bun scripts/spreadsheet-preview-e2e.ts --phase=before|after --allow-mutations --instance=<id>
// Reports and panel screenshots go to .openbot-build/spreadsheet-preview-e2e/<phase>.
const OUT = resolve(ROOT, ".openbot-build/spreadsheet-preview-e2e");
const SOURCE = resolve(ROOT, "packages/contracts/src/spreadsheet-workbook.ts");
interface PreviewCase {
  filename: string;
  sheet: string;
  cases: PreviewCase[];
// Number format expectations follow Excel's format code rules: one section applies to every number,
// Excel puts the minus sign before the whole result, and quoted text shows as written.
// https://support.microsoft.com/en-US/excel/review-guidelines-for-customizing-a-number-format
    filename: "spreadsheet-dates-1900.xlsx",
    sheet: "Dates 1900",
    filename: "spreadsheet-dates-1904.xlsx",
    sheet: "Dates 1904",
  {
    filename: "spreadsheet-number-formats.xlsx",
    sheet: "Number formats",
    cases: [
      { id: "dollar-prefix", expected: "$1,234.50" },
      { id: "negative-dollar-prefix", expected: "-$1,234.50" },
      { id: "spaced-prefix", expected: "USD 1234.50" },
      { id: "prefix-and-percent", expected: "Gain 12.5%" },
      { id: "suffix", expected: "2.50 kg" },
      { id: "text-only", expected: "Total" },
    ],
  },
interface CaseResult extends PreviewCase {
  filename: string;
  source: "packages/contracts/src/spreadsheet-workbook.ts",
      filename: workbook.filename,
    command: "spreadsheet-preview-e2e",
  session = await connectToDevApp(instance.remoteDebuggingPort, createOpenBotLogger("spreadsheet-preview-e2e"), {
    stage = `Render ${workbook.filename} in FilePreviewPanel`;
    const filename = workbook.filename;
    const table = panel.getByRole("table", { name: workbook.sheet, exact: true });
    for (const result of report.cases.filter((entry) => entry.filename === filename)) {
    const screenshot = filename.replace(/\.xlsx$/u, ".png");
