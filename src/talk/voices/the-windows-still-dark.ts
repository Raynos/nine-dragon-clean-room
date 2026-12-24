import said from '../../../story/voices/the-windows-still-dark/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-windows-still-dark/*.m4a', { eager: true, import: 'default', query: '?url' }) };
