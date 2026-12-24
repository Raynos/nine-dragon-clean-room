import said from '../../../story/voices/m4/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m4/*.m4a', { eager: true, import: 'default', query: '?url' }) };
