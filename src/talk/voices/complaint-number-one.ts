import said from '../../../story/voices/complaint-number-one/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/complaint-number-one/*.m4a', { eager: true, import: 'default', query: '?url' }) };
