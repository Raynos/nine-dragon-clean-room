import said from '../../../story/voices/nine-misses/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/nine-misses/*.m4a', { eager: true, import: 'default', query: '?url' }) };
