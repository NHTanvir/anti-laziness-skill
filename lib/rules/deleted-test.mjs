import { isTestFile } from '../langs.mjs';

export default {
  id: 'deleted-test',
  severity: 'high',
  description: 'test file deleted',
  test(file) {
    if (file.status !== 'deleted' || !isTestFile(file.oldPath || file.path)) return [];
    return [{ line: 1, message: 'test file deleted', snippet: '' }];
  },
};
