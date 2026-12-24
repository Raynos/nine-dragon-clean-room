import said from '../../../story/voices/m6/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/m6/*.m4a', { eager: true, import: 'default', query: '?url' }) };
