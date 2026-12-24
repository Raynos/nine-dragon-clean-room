import said from '../../../story/voices/m15/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m15/*.m4a', { eager: true, import: 'default', query: '?url' }) };
