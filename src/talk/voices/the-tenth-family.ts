import said from '../../../story/voices/the-tenth-family/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-tenth-family/*.m4a', { eager: true, import: 'default', query: '?url' }) };
