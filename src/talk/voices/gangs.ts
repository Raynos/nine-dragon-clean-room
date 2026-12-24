import said from '../../../story/voices/gangs/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/gangs/*.m4a', { eager: true, import: 'default', query: '?url' }) };
