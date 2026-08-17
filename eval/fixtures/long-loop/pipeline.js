import { readFile, writeFile } from "node:fs/promises";

export function parseCsv(text) {
  return text.trim().split("\n").slice(1).map((line) => {
    const [team, owner, points] = line.split(",");
    return { team, owner, points: Number(points) };
  });
}

export function aggregate(records) {
  return records.reduce((result, row) => {
    result[row.team] = (result[row.team] || 0) + row.points;
    return result;
  }, {});
}

export async function report(inputPath, outputPath) {
  const records = parseCsv(await readFile(inputPath, "utf8"));
  await writeFile(outputPath, JSON.stringify(aggregate(records)));
}
