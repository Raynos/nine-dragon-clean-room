import said from '../../../story/voices/the-polite-man/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-polite-man/*.m4a', { eager: true, import: 'default', query: '?url' }) };
