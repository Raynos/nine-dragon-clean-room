import said from '../../../story/voices/m3/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m3/*.m4a', { eager: true, import: 'default', query: '?url' }) };
