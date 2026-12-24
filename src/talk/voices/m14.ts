import said from '../../../story/voices/m14/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m14/*.m4a', { eager: true, import: 'default', query: '?url' }) };
