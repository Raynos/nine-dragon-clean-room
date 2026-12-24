import said from '../../../story/voices/m17/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m17/*.m4a', { eager: true, import: 'default', query: '?url' }) };
