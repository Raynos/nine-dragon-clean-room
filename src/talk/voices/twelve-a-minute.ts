import said from '../../../story/voices/twelve-a-minute/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/twelve-a-minute/*.m4a', { eager: true, import: 'default', query: '?url' }) };
