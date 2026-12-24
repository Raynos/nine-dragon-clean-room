import said from '../../../story/voices/dead-on-paper/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/dead-on-paper/*.m4a', { eager: true, import: 'default', query: '?url' }) };
