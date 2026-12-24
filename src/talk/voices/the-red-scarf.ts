import said from '../../../story/voices/the-red-scarf/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-red-scarf/*.m4a', { eager: true, import: 'default', query: '?url' }) };
