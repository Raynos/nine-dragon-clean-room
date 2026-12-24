import said from '../../../story/voices/the-other-uncle/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-other-uncle/*.m4a', { eager: true, import: 'default', query: '?url' }) };
