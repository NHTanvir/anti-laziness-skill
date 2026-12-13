const ASSERT = /\b(assert\w*|expect|should|self\.assert\w+|t\.(Error|Errorf|Fatal|Fatalf|Fail|FailNow)|require\.\w+|assertThat|XCTAssert\w*)\s*[(.]/;

export default {
  id: 'fewer-assertions',
  severity: 'high',
  description: 'test file loses assertions',
  test(file, added, removed, lang) {
    if (!lang.test || file.status === 'deleted') return [];
    const gone = removed.filter((l) => ASSERT.test(l.text));
    const kept = added.filter((l) => ASSERT.test(l.text)).length;
    if (gone.length <= kept) return [];
    return [{ line: gone[0].at, message: `assertions went from ${gone.length} removed to ${kept} added (net -${gone.length - kept})`, snippet: gone[0].text }];
  },
};
