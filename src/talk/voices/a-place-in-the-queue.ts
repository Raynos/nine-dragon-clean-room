import said from '../../../story/voices/a-place-in-the-queue/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/a-place-in-the-queue/*.m4a', { eager: true, import: 'default', query: '?url' }) };
