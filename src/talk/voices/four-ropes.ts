import said from '../../../story/voices/four-ropes/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/four-ropes/*.m4a', { eager: true, import: 'default', query: '?url' }) };
