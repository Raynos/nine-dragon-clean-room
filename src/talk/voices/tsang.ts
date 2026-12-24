import said from '../../../story/voices/tsang/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/tsang/*.m4a', { eager: true, import: 'default', query: '?url' }) };
