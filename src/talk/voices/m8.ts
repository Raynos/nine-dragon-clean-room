import said from '../../../story/voices/m8/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m8/*.m4a', { eager: true, import: 'default', query: '?url' }) };
