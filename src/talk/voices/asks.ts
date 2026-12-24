import said from '../../../story/voices/asks/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/asks/*.m4a', { eager: true, import: 'default', query: '?url' }) };
