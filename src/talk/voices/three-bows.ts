import said from '../../../story/voices/three-bows/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/three-bows/*.m4a', { eager: true, import: 'default', query: '?url' }) };
