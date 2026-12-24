import said from '../../../story/voices/he-never-used-to-write/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/he-never-used-to-write/*.m4a', { eager: true, import: 'default', query: '?url' }) };
