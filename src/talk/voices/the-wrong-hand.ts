import said from '../../../story/voices/the-wrong-hand/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-wrong-hand/*.m4a', { eager: true, import: 'default', query: '?url' }) };
