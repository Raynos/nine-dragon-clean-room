import said from '../../../story/voices/m1/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m1/*.m4a', { eager: true, import: 'default', query: '?url' }) };
