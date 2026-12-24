import said from '../../../story/voices/rooms/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/rooms/*.m4a', { eager: true, import: 'default', query: '?url' }) };
