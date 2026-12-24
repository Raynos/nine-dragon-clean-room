import said from '../../../story/voices/the-wall/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-wall/*.m4a', { eager: true, import: 'default', query: '?url' }) };
