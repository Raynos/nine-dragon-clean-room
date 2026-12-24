import said from '../../../story/voices/seven-doors/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/seven-doors/*.m4a', { eager: true, import: 'default', query: '?url' }) };
