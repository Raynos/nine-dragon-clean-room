import said from '../../../story/voices/chow/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/chow/*.m4a', { eager: true, import: 'default', query: '?url' }) };
