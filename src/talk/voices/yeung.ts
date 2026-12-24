import said from '../../../story/voices/yeung/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/yeung/*.m4a', { eager: true, import: 'default', query: '?url' }) };
