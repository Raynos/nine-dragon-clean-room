import said from '../../../story/voices/m12/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m12/*.m4a', { eager: true, import: 'default', query: '?url' }) };
