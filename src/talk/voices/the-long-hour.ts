import said from '../../../story/voices/the-long-hour/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-long-hour/*.m4a', { eager: true, import: 'default', query: '?url' }) };
