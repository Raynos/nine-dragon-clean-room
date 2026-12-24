import said from '../../../story/voices/mak/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/mak/*.m4a', { eager: true, import: 'default', query: '?url' }) };
