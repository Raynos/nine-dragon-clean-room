import said from '../../../story/voices/m20/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m20/*.m4a', { eager: true, import: 'default', query: '?url' }) };
