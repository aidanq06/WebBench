import { ownerRequest } from '../server/owner.js'

export default {
  fetch(request: Request) {
    return ownerRequest(request, process.env)
  },
}
