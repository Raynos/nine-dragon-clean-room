import said from '../../../story/voices/the-dark-tour/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-dark-tour/*.m4a', { eager: true, import: 'default', query: '?url' }) };
