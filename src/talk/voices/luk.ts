import said from '../../../story/voices/luk/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/luk/*.m4a', { eager: true, import: 'default', query: '?url' }) };
