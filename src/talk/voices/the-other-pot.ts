import said from '../../../story/voices/the-other-pot/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-other-pot/*.m4a', { eager: true, import: 'default', query: '?url' }) };
