// GLM's trainer turns a missing reasoning_content into an empty think block, which teaches it to skip thinking.
// Revisions reason about pictures that this text dataset does not include, so theirs stays in the archive.
export function approved(rows) {
  const records = new Map(rows.map((row) => [row.id, row]))
  return rows
    .filter((r) => r.decision === 'approved' && Array.isArray(r.report?.warnings) && !r.report.warnings.length && r.result?.recipe)
    .map((row) => {
      const inputs = [row.prompt]
      for (let r = row; r?.parent; r = records.get(r.parent)) {
        if (r.direction) inputs.splice(1, 0, r.direction)
      }
      return {
        messages: [
          { role: 'user', content: inputs.join('\n\nRevision request:\n') },
          {
            role: 'assistant',
            content: JSON.stringify(row.result.recipe),
            reasoning_content: (!row.parent && row.result.reasoning) || undefined,
          },
        ],
      }
    })
}
