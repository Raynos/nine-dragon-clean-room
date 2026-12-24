import said from '../../../story/voices/counters/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/counters/*.m4a', { eager: true, import: 'default', query: '?url' }) };
