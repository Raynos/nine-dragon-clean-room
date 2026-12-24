import said from '../../../story/voices/stoker/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/stoker/*.m4a', { eager: true, import: 'default', query: '?url' }) };
