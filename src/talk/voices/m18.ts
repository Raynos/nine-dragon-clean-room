import said from '../../../story/voices/m18/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m18/*.m4a', { eager: true, import: 'default', query: '?url' }) };
