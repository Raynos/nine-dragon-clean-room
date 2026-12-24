import said from '../../../story/voices/m11/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m11/*.m4a', { eager: true, import: 'default', query: '?url' }) };
